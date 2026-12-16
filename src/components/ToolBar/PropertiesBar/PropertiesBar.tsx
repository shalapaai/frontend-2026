import { useCallback, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Button } from "../../ui/Button/Button";
import { BackgroundPicker } from "../BackgroundPicker/BackgroundPicker";
import { TextStylePanel } from "../TextStylePanel/TextStylePanel";
import styles from "./PropertiesBar.module.css";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { addObject, updateObject } from "../../../store/slices/presentationSlice";
import { selectActiveSlide, selectSelectedObject } from "../../../store/selectors";
import { setToast } from "../../../store/slices/uiSlice";
import { uploadSlideImage } from "../../../services/storage";

function PropertiesBar() {
    const dispatch = useAppDispatch();
    const presentation = useAppSelector(state => state.presentation);
    const activeSlideId = useAppSelector(state => state.viewModel.activeSlideId);
    const activeSlide = useAppSelector(selectActiveSlide);
    const selectedObject = useAppSelector(selectSelectedObject);

    const imageInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const handleImageChange = useCallback(
        async (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";

            const slideId = activeSlideId;
            if (!file || !slideId) return;

            setIsUploading(true);
            try {
                const src = await uploadSlideImage(file);
                dispatch(addObject({
                    slideId,
                    object: {
                        type: "image",
                        src,
                        x: 200,
                        y: 150,
                        width: 300,
                        height: 200,
                    },
                }));
            } catch (error) {
                dispatch(setToast({
                    message: error instanceof Error ? error.message : "Не удалось загрузить изображение",
                    type: "error",
                }));
            } finally {
                setIsUploading(false);
            }
        },
        [activeSlideId, dispatch],
    );

    if (!presentation) return null;
    return (
        <section className={styles.bar} aria-label="Свойства слайда и текста">
            <Button
                text="Добавить текстовое поле"
                className={styles.button}
                onClick={() => {
                    if (!activeSlide) {
                        alert("Нет активного слайда");
                        return;
                    }
                    dispatch(addObject({
                        slideId: activeSlide.id,
                        object: {
                            type: "text",
                            x: 600,
                            y: 300,
                            width: 300,
                            height: 100,
                            fontSize: 18,
                            fontColor: "#000000",
                            fontFamily: "Arial",
                            text: "",
                        },
                    }));
                }}
            />
            <Button
                className={styles.button}
                text={isUploading ? "Загрузка…" : "Добавить изображение"}
                onClick={() => {
                    if (isUploading) return;
                    if (!activeSlide) {
                        alert("Нет активного слайда");
                        return;
                    }

                    imageInputRef.current?.click();
                }}
            />
            <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleImageChange}
            />
            

            {activeSlide && (
                <BackgroundPicker
                    key={activeSlide.id}
                    activeSlide={activeSlide}
                />
            )}
            {activeSlide && selectedObject?.type === "text" && (
                <TextStylePanel
                    object={selectedObject}
                    onChange={style => dispatch(updateObject({
                        slideId: activeSlide.id,
                        objectId: selectedObject.id,
                        changes: style,
                    }))}
                />
            )}
        </section>
    );
}

export { PropertiesBar };

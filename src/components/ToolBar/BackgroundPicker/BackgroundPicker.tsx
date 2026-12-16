import { useAppDispatch } from "../../../store/hooks";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { Slide } from "../../../types/slide";
import {
    setSlideBackgroundColor,
    setSlideBackgroundImage,
    setSlideBackgroundGradient,
    clearSlideBackground,
} from "../../../store/slices/presentationSlice";
import styles from "./BackgroundPicker.module.css";
import { setToast } from "../../../store/slices/uiSlice";
import { uploadSlideImage } from "../../../services/storage";

type BackgroundPickerProps = {
    activeSlide: Slide;
};

function BackgroundPicker({ activeSlide }: BackgroundPickerProps) {
    const dispatch = useAppDispatch();
    const controlRef = useRef<HTMLDivElement>(null);
    const activeSlideId = activeSlide.id;
    const [backgroundType, setBackgroundType] = useState(activeSlide.background.type);
    const backgroundInputRef = useRef<HTMLInputElement>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const handlePointerDown = (event: PointerEvent) => {
            if (event.target instanceof Node && !controlRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            setIsOpen(false);
            controlRef.current?.querySelector("button")?.focus();
        };

        document.addEventListener("pointerdown", handlePointerDown, true);
        document.addEventListener("keydown", handleKeyDown, true);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown, true);
            document.removeEventListener("keydown", handleKeyDown, true);
        };
    }, [isOpen]);

    const gradient = activeSlide.background.type === "gradient" ? activeSlide.background : null;
    const gradientColors = gradient?.colors ?? ["#ffffff", "#0b57d0"];

    const changeGradient = (
        colors = gradientColors,
        angle = gradient?.angle ?? 90,
        gradientType = gradient?.gradientType ?? "linear",
    ) => {
        dispatch(setSlideBackgroundGradient({
            slideId: activeSlideId,
            colors,
            angle,
            gradientType,
        }));
    };

    const handleBackgroundImageChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file || !activeSlideId) return;
        const slideId = activeSlideId;

        setIsUploading(true);
        try {
            const src = await uploadSlideImage(file);
            dispatch(setSlideBackgroundImage({ slideId, imageUrl: src }));
        } catch (error) {
            dispatch(setToast({
                message: error instanceof Error ? error.message : "Не удалось загрузить фоновое изображение",
                type: "error",
            }));
        } finally {
            setIsUploading(false);
        }
    }, [activeSlideId, dispatch]);


    return (
        <div
            ref={controlRef}
            className={styles.backgroundControl}
            onKeyDown={event => event.stopPropagation()}
        >
            <button
                type="button"
                className={styles.toolbarButton}
                aria-expanded={isOpen}
                onClick={() => setIsOpen(previous => !previous)}
            >
                Изменить фон слайда
            </button>
            {isOpen && (
                <div className={styles.backgroundPanel}>
                    <label>
                        Тип фона
                        <select
                            value={backgroundType}
                            onChange={event => {
                                const type = event.currentTarget.value;
                                if (type !== "color" && type !== "gradient" && type !== "image") return;
                                setBackgroundType(type);
                                if (type === "color") {
                                    const color = activeSlide.background.type === "color"
                                        ? activeSlide.background.color : "#ffffff";
                                    dispatch(setSlideBackgroundColor({ slideId: activeSlideId, color }));
                                } else if (type === "gradient") {
                                    changeGradient();
                                }
                            }}
                        >
                            <option value="color">Цвет</option>
                            <option value="gradient">Градиент</option>
                            <option value="image">Картинка</option>
                        </select>
                    </label>
                    {backgroundType === "color" && (
                    <label>
                        Цвет фона
                        <input
                            type="color"
                            value={activeSlide.background.type === "color"
                                ? activeSlide.background.color : "#ffffff"}
                            onChange={event => {
                                const color = event.currentTarget.value;
                                dispatch(setSlideBackgroundColor({ slideId: activeSlideId, color }));
                            }}
                        />
                    </label>
                    )}
                    {backgroundType === "image" && (
                    <>
                    <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => backgroundInputRef.current?.click()}
                    >
                        {isUploading ? "Загрузка…" : "Добавить фоновое изображение"}
                    </button>
                    <input
                        ref={backgroundInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/gif,image/webp"
                        hidden
                        onChange={handleBackgroundImageChange}
                    />

                    </>
                    )}
                    {backgroundType === "gradient" && (
                    <fieldset className={styles.gradientControls}>
                        <legend>Градиент</legend>
                        <label>
                            Тип
                            <select
                                value={gradient?.gradientType ?? "linear"}
                                onChange={event => changeGradient(
                                    gradientColors,
                                    gradient?.angle ?? 90,
                                    event.currentTarget.value === "radial" ? "radial" : "linear",
                                )}
                            >
                                <option value="linear">Линейный</option>
                                <option value="radial">Радиальный</option>
                            </select>
                        </label>
                        {[0, 1].map(index => (
                            <label key={index}>
                                Цвет {index + 1}
                                <input
                                    type="color"
                                    value={gradientColors[index]}
                                    onChange={event => {
                                        const colors = [...gradientColors];
                                        colors[index] = event.currentTarget.value;
                                        changeGradient(colors);
                                    }}
                                />
                            </label>
                        ))}
                        <label>
                            Угол: {gradient?.angle ?? 90}°
                            <input
                                type="range"
                                min="0"
                                max="360"
                                value={gradient?.angle ?? 90}
                                disabled={gradient?.gradientType === "radial"}
                                onChange={event => changeGradient(
                                    gradientColors, Number(event.currentTarget.value),
                                )}
                            />
                        </label>
                    </fieldset>
                    )}
                    <button type="button" onClick={() => {
                        dispatch(clearSlideBackground({ slideId: activeSlideId }));
                        setBackgroundType("color");
                    }}>
                        Убрать фон
                    </button>
                </div>
            )}
        </div>    
    );
}

export { BackgroundPicker };
